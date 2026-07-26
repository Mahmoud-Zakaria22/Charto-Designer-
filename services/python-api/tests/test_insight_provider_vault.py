from __future__ import annotations

from pydantic import SecretStr

from app.core.config import Settings
from app.insights.vault import ProviderConfigurationVault


def test_provider_credentials_are_encrypted_and_tamper_evident() -> None:
    vault = ProviderConfigurationVault(Settings().insight_provider_encryption_key)
    ciphertext = vault.seal(SecretStr("super-secret-provider-token"))
    assert "super-secret-provider-token" not in ciphertext
    assert vault.open(ciphertext).get_secret_value() == "super-secret-provider-token"

    try:
        vault.open(ciphertext[:-2] + "aa")
    except ValueError as exc:
        assert "could not be decrypted" in str(exc)
    else:
        raise AssertionError("Tampered provider credential was accepted.")
