from __future__ import annotations

import hashlib
import html
import io
import mimetypes
import posixpath
import re
from dataclasses import dataclass
from pathlib import PurePosixPath
from xml.etree import ElementTree
from xml.etree.ElementTree import Element
from zipfile import BadZipFile, ZipFile, ZipInfo

from app.templates.errors import TemplateImportError

EMU_PER_INCH = 914_400
MAX_ARCHIVE_ENTRIES = 2_000
MAX_UNCOMPRESSED_BYTES = 150 * 1024 * 1024
MAX_MEDIA_BYTES = 25 * 1024 * 1024
MAX_SLIDES = 500

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
}
RELATIONSHIP_ID = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
RELATIONSHIP_NS = {"rel": "http://schemas.openxmlformats.org/package/2006/relationships"}


@dataclass(frozen=True)
class InspectedMedia:
    archive_path: str
    content: bytes
    mime_type: str
    sha256: str


@dataclass(frozen=True)
class InspectedPreview:
    content: bytes
    slide_index: int


@dataclass(frozen=True)
class InspectedPptx:
    layout: dict[str, object]
    media: list[InspectedMedia]
    previews: list[InspectedPreview]
    slide_count: int
    slide_height_emu: int
    slide_width_emu: int
    theme: dict[str, object]


class PptxInspector:
    def inspect(self, content: bytes) -> InspectedPptx:
        if not content.startswith(b"PK"):
            raise TemplateImportError("PPTX_INVALID", "The file is not a valid PPTX package.")
        try:
            with ZipFile(io.BytesIO(content)) as archive:
                infos = archive.infolist()
                self._validate_archive(infos)
                names = {info.filename for info in infos}
                required = {"[Content_Types].xml", "ppt/presentation.xml"}
                if not required.issubset(names):
                    raise TemplateImportError(
                        "PPTX_INVALID",
                        "The package is missing required presentation parts.",
                    )
                presentation = self._read_xml(archive, "ppt/presentation.xml")
                width, height = self._slide_dimensions(presentation)
                slide_paths = self._slide_paths(archive, names, presentation)
                theme = self._theme(archive, names)
                media = self._media(archive, infos)
                slides: list[dict[str, object]] = []
                previews: list[InspectedPreview] = []
                for index, path in enumerate(slide_paths):
                    slide = self._read_xml(archive, path)
                    slots = self._slots(slide)
                    slides.append({"index": index, "slots": slots})
                    previews.append(
                        InspectedPreview(
                            content=self._preview_svg(index, width, height, slots),
                            slide_index=index,
                        )
                    )
                return InspectedPptx(
                    layout={
                        "version": 1,
                        "slideSize": {
                            "height": round(height / EMU_PER_INCH, 4),
                            "width": round(width / EMU_PER_INCH, 4),
                        },
                        "slides": slides,
                    },
                    media=media,
                    previews=previews,
                    slide_count=len(slide_paths),
                    slide_height_emu=height,
                    slide_width_emu=width,
                    theme=theme,
                )
        except BadZipFile as exc:
            raise TemplateImportError(
                "PPTX_INVALID",
                "The file is not a readable PPTX package.",
            ) from exc

    def _validate_archive(self, infos: list[ZipInfo]) -> None:
        if not infos or len(infos) > MAX_ARCHIVE_ENTRIES:
            raise TemplateImportError(
                "PPTX_LIMIT_EXCEEDED",
                "The PPTX contains too many package entries.",
            )
        total = 0
        seen: set[str] = set()
        for info in infos:
            path = PurePosixPath(info.filename)
            if path.is_absolute() or ".." in path.parts or "\\" in info.filename:
                raise TemplateImportError(
                    "PPTX_UNSAFE_PATH",
                    "The PPTX contains an unsafe package path.",
                )
            if info.filename in seen:
                raise TemplateImportError(
                    "PPTX_DUPLICATE_PART",
                    "The PPTX contains duplicate package parts.",
                )
            seen.add(info.filename)
            lower_path = info.filename.lower()
            if (
                lower_path.endswith("vbaproject.bin")
                or lower_path.startswith("ppt/activex/")
                or lower_path.startswith("ppt/embeddings/")
            ):
                raise TemplateImportError(
                    "PPTX_ACTIVE_CONTENT",
                    "Templates with active or embedded content are not supported.",
                )
            if info.flag_bits & 0x1:
                raise TemplateImportError(
                    "PPTX_ENCRYPTED",
                    "Encrypted PPTX packages are not supported.",
                )
            total += info.file_size
            if total > MAX_UNCOMPRESSED_BYTES:
                raise TemplateImportError(
                    "PPTX_LIMIT_EXCEEDED",
                    "The expanded PPTX is too large.",
                )
            if (
                info.file_size > 1_000_000
                and info.compress_size > 0
                and info.file_size / info.compress_size > 200
            ):
                raise TemplateImportError(
                    "PPTX_LIMIT_EXCEEDED",
                    "The PPTX compression ratio is unsafe.",
                )

    def _read_xml(self, archive: ZipFile, path: str) -> Element:
        payload = archive.read(path)
        if len(payload) > 10 * 1024 * 1024:
            raise TemplateImportError(
                "PPTX_LIMIT_EXCEEDED",
                f"The presentation part {path} is too large.",
            )
        if b"<!DOCTYPE" in payload.upper() or b"<!ENTITY" in payload.upper():
            raise TemplateImportError(
                "PPTX_UNSAFE_XML",
                "The PPTX contains unsupported XML declarations.",
            )
        try:
            return ElementTree.fromstring(payload)
        except ElementTree.ParseError as exc:
            raise TemplateImportError(
                "PPTX_INVALID_XML",
                f"The presentation part {path} is invalid.",
            ) from exc

    def _slide_dimensions(self, presentation: Element) -> tuple[int, int]:
        size = presentation.find("p:sldSz", NS)
        if size is None:
            raise TemplateImportError(
                "PPTX_DIMENSIONS_MISSING",
                "The presentation does not declare slide dimensions.",
            )
        try:
            width = int(size.attrib["cx"])
            height = int(size.attrib["cy"])
        except (KeyError, ValueError) as exc:
            raise TemplateImportError(
                "PPTX_DIMENSIONS_INVALID",
                "The presentation slide dimensions are invalid.",
            ) from exc
        if width <= 0 or height <= 0:
            raise TemplateImportError(
                "PPTX_DIMENSIONS_INVALID",
                "The presentation slide dimensions must be positive.",
            )
        return width, height

    def _slide_paths(
        self,
        archive: ZipFile,
        names: set[str],
        presentation: Element,
    ) -> list[str]:
        relationships_path = "ppt/_rels/presentation.xml.rels"
        if relationships_path not in names:
            raise TemplateImportError(
                "PPTX_RELATIONSHIPS_MISSING",
                "The presentation slide relationships are missing.",
            )
        relationships = self._read_xml(archive, relationships_path)
        targets = {
            relation.attrib["Id"]: relation.attrib["Target"]
            for relation in relationships.findall("rel:Relationship", RELATIONSHIP_NS)
            if relation.attrib.get("Id")
            and relation.attrib.get("Target")
            and relation.attrib.get("TargetMode") != "External"
        }
        slide_paths: list[str] = []
        for slide_id in presentation.findall(".//p:sldId", NS):
            relationship_id = slide_id.attrib.get(RELATIONSHIP_ID)
            target = targets.get(relationship_id or "")
            if target is None:
                raise TemplateImportError(
                    "PPTX_SLIDE_RELATIONSHIP_INVALID",
                    "A presentation slide relationship is invalid.",
                )
            normalized = posixpath.normpath(
                target.lstrip("/") if target.startswith("/") else f"ppt/{target}"
            )
            if normalized not in names or not normalized.startswith("ppt/slides/"):
                raise TemplateImportError(
                    "PPTX_SLIDE_RELATIONSHIP_INVALID",
                    "A presentation slide target is invalid.",
                )
            slide_paths.append(normalized)
        if not slide_paths:
            raise TemplateImportError("PPTX_SLIDES_MISSING", "The PPTX has no slides.")
        if len(slide_paths) > MAX_SLIDES:
            raise TemplateImportError(
                "PPTX_LIMIT_EXCEEDED",
                f"Templates may contain at most {MAX_SLIDES} slides.",
            )
        if len(slide_paths) != len(set(slide_paths)):
            raise TemplateImportError(
                "PPTX_SLIDE_RELATIONSHIP_INVALID",
                "The presentation contains duplicate slide relationships.",
            )
        return slide_paths

    def _theme(self, archive: ZipFile, names: set[str]) -> dict[str, object]:
        paths = sorted(name for name in names if name.startswith("ppt/theme/theme"))
        if not paths:
            return {"colors": {}, "majorFont": None, "minorFont": None}
        root = self._read_xml(archive, paths[0])
        colors: dict[str, str] = {}
        scheme = root.find(".//a:clrScheme", NS)
        if scheme is not None:
            for entry in list(scheme):
                name = entry.tag.rsplit("}", 1)[-1]
                color = entry.find("./*")
                if color is None:
                    continue
                value = color.attrib.get("val") or color.attrib.get("lastClr")
                if value and re.fullmatch(r"[0-9A-Fa-f]{6}", value):
                    colors[name] = f"#{value.upper()}"
        major = root.find(".//a:themeElements/a:fontScheme/a:majorFont/a:latin", NS)
        minor = root.find(".//a:themeElements/a:fontScheme/a:minorFont/a:latin", NS)
        return {
            "colors": colors,
            "majorFont": major.attrib.get("typeface") if major is not None else None,
            "minorFont": minor.attrib.get("typeface") if minor is not None else None,
        }

    def _media(self, archive: ZipFile, infos: list[ZipInfo]) -> list[InspectedMedia]:
        media: list[InspectedMedia] = []
        total = 0
        for info in sorted(infos, key=lambda item: item.filename):
            if not info.filename.startswith("ppt/media/") or info.is_dir():
                continue
            total += info.file_size
            if info.file_size > MAX_MEDIA_BYTES or total > MAX_MEDIA_BYTES:
                raise TemplateImportError(
                    "PPTX_MEDIA_LIMIT_EXCEEDED",
                    "Template media exceeds the safe extraction limit.",
                )
            payload = archive.read(info)
            mime_type = mimetypes.guess_type(info.filename)[0] or "application/octet-stream"
            media.append(
                InspectedMedia(
                    archive_path=info.filename,
                    content=payload,
                    mime_type=mime_type,
                    sha256=hashlib.sha256(payload).hexdigest(),
                )
            )
        return media

    def _slots(self, slide: Element) -> list[dict[str, object]]:
        slots: list[dict[str, object]] = []
        nodes = [
            *slide.findall(".//p:sp", NS),
            *slide.findall(".//p:graphicFrame", NS),
            *slide.findall(".//p:pic", NS),
        ]
        for index, node in enumerate(nodes):
            transform = node.find(".//a:xfrm", NS)
            if transform is None:
                transform = node.find(".//p:xfrm", NS)
            if transform is None:
                continue
            offset = transform.find("a:off", NS)
            extent = transform.find("a:ext", NS)
            if offset is None or extent is None:
                continue
            try:
                x = int(offset.attrib["x"])
                y = int(offset.attrib["y"])
                width = int(extent.attrib["cx"])
                height = int(extent.attrib["cy"])
            except (KeyError, ValueError):
                continue
            if width <= 0 or height <= 0:
                continue
            properties = node.find(".//p:cNvPr", NS)
            name = (
                properties.attrib.get("name", f"Shape {index + 1}")
                if properties is not None
                else f"Shape {index + 1}"
            )
            placeholder = node.find(".//p:ph", NS)
            placeholder_type = (
                placeholder.attrib.get("type", "body") if placeholder is not None else None
            )
            text_value = " ".join(
                part.text.strip()
                for part in node.findall(".//a:t", NS)
                if part.text and part.text.strip()
            )[:200]
            kind = self._slot_type(node.tag, placeholder_type, text_value)
            slots.append(
                {
                    "height": round(height / EMU_PER_INCH, 4),
                    "id": f"slide-slot-{index + 1}",
                    "name": name[:120],
                    "placeholder": placeholder_type,
                    "sampleText": text_value,
                    "type": kind,
                    "width": round(width / EMU_PER_INCH, 4),
                    "x": round(x / EMU_PER_INCH, 4),
                    "y": round(y / EMU_PER_INCH, 4),
                }
            )
        return slots

    def _slot_type(
        self,
        tag: str,
        placeholder: str | None,
        text_value: str,
    ) -> str:
        if tag.endswith("}pic"):
            return "image"
        if placeholder in {"chart", "obj"} or tag.endswith("}graphicFrame"):
            return "chart"
        if text_value or placeholder in {"title", "ctrTitle", "subTitle", "body"}:
            return "text"
        return "shape"

    def _preview_svg(
        self,
        slide_index: int,
        width_emu: int,
        height_emu: int,
        slots: list[dict[str, object]],
    ) -> bytes:
        view_width = 800
        view_height = max(200, round(view_width * height_emu / width_emu))
        boxes: list[str] = []
        for slot in slots:
            x = float(str(slot["x"])) * EMU_PER_INCH / width_emu * view_width
            y = float(str(slot["y"])) * EMU_PER_INCH / height_emu * view_height
            width = float(str(slot["width"])) * EMU_PER_INCH / width_emu * view_width
            height = float(str(slot["height"])) * EMU_PER_INCH / height_emu * view_height
            label = html.escape(str(slot["sampleText"] or slot["name"])[:54])
            kind = html.escape(str(slot["type"]))
            boxes.append(
                f'<rect x="{x:.2f}" y="{y:.2f}" width="{width:.2f}" '
                f'height="{height:.2f}" rx="8" fill="#FFFFFF" '
                f'stroke="#2ED0BF" stroke-width="2"/>'
                f'<text x="{x + 10:.2f}" y="{y + 20:.2f}" '
                f'font-family="Arial" font-size="13" fill="#014B63">{label}</text>'
                f'<text x="{x + 10:.2f}" y="{y + 38:.2f}" '
                f'font-family="Arial" font-size="10" fill="#CC2F67">{kind}</text>'
            )
        payload = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{view_width}" '
            f'height="{view_height}" viewBox="0 0 {view_width} {view_height}">'
            '<rect width="100%" height="100%" fill="#EEF1F3"/>'
            f'<text x="18" y="{view_height - 18}" font-family="Arial" '
            f'font-size="12" fill="#6A7882">Slide {slide_index + 1}</text>'
            f"{''.join(boxes)}</svg>"
        )
        return payload.encode("utf-8")
