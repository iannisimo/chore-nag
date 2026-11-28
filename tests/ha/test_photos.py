"""Photo upload, serving and monthly cleanup."""

from __future__ import annotations

from datetime import UTC, datetime
from pathlib import Path
import re

import aiohttp
import pytest
from pytest_homeassistant_custom_component.common import CLIENT_ID, async_fire_time_changed

from custom_components.chore_nag.photos import async_cleanup_photos

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 100


@pytest.fixture
def media_dir(hass, tmp_path) -> Path:
    hass.config.media_dirs = {"local": str(tmp_path)}
    return tmp_path


def _form(data: bytes, content_type: str = "image/jpeg", filename: str = "x.jpg") -> aiohttp.FormData:
    form = aiohttp.FormData()
    form.add_field("file", data, filename=filename, content_type=content_type)
    return form


async def test_upload_and_get(hass, media_dir, coordinator, hass_client):
    client = await hass_client()
    response = await client.post("/api/chore_nag/photo", data=_form(JPEG))
    assert response.status == 200
    photo_id = (await response.json())["photo_id"]
    assert re.match(r"^2026-11/[0-9a-f]{32}\.jpg$", photo_id)
    assert (media_dir / "chore_nag" / photo_id).read_bytes() == JPEG

    response = await client.get(f"/api/chore_nag/photo/{photo_id}")
    assert response.status == 200
    assert await response.read() == JPEG


async def test_upload_png_extension(hass, media_dir, coordinator, hass_client):
    client = await hass_client()
    response = await client.post("/api/chore_nag/photo", data=_form(b"\x89PNG....", "image/png", "x.png"))
    assert response.status == 200
    assert (await response.json())["photo_id"].endswith(".png")


async def test_requires_auth(hass, media_dir, coordinator, hass_client_no_auth):
    client = await hass_client_no_auth()
    response = await client.post("/api/chore_nag/photo", data=_form(JPEG))
    assert response.status == 401
    response = await client.get("/api/chore_nag/photo/2026-11/" + "a" * 32 + ".jpg")
    assert response.status == 401


async def test_bad_ids_404(hass, media_dir, coordinator, hass_client):
    secret = media_dir / "secret.jpg"
    secret.write_bytes(b"secret")
    (media_dir / "chore_nag" / "2026-11").mkdir(parents=True)
    client = await hass_client()
    for path in (
        "/api/chore_nag/photo/2026-11/../../secret.jpg",
        "/api/chore_nag/photo/2026-11/%2Fetc%2Fpasswd",
        "/api/chore_nag/photo/2026-11/abc.jpg",
        "/api/chore_nag/photo/2026-11/" + "A" * 32 + ".jpg",
        "/api/chore_nag/photo/2026-11/" + "a" * 32 + ".exe",
        "/api/chore_nag/photo/26-11/" + "a" * 32 + ".jpg",
        "/api/chore_nag/photo/2026-11/" + "a" * 32 + ".jpg",  # well-formed but missing
    ):
        response = await client.get(path)
        assert response.status == 404, path
    # Encoded traversal is already rejected by HA's security filter middleware (400) before the view.
    for path in (
        "/api/chore_nag/photo/..%2F..%2Fsecret.jpg",
        "/api/chore_nag/photo/2026-11/..%2F..%2Fsecret.jpg",
        "/api/chore_nag/photo/..%2F/secret.jpg",
    ):
        response = await client.get(path)
        assert response.status in (400, 404), path


async def test_too_large_413(hass, media_dir, coordinator, hass_client):
    client = await hass_client()
    response = await client.post("/api/chore_nag/photo", data=_form(b"0" * (10 * 1024 * 1024 + 1)))
    assert response.status == 413
    assert not list((media_dir / "chore_nag").rglob("*.jpg")) if (media_dir / "chore_nag").exists() else True


async def test_wrong_type_415(hass, media_dir, coordinator, hass_client):
    client = await hass_client()
    response = await client.post("/api/chore_nag/photo", data=_form(b"hello", "text/plain", "x.txt"))
    assert response.status == 415


async def test_missing_file_field_400(hass, media_dir, coordinator, hass_client):
    client = await hass_client()
    form = aiohttp.FormData()
    form.add_field("other", "x")
    response = await client.post("/api/chore_nag/photo", data=form)
    assert response.status == 400


async def test_cleanup_keeps_only_month(hass, media_dir):
    base = media_dir / "chore_nag"
    for month in ("2026-09", "2026-10", "2026-11"):
        (base / month).mkdir(parents=True)
        (base / month / ("a" * 32 + ".jpg")).write_bytes(JPEG)
    (base / "notes").mkdir()
    await async_cleanup_photos(hass, "2026-11")
    assert sorted(p.name for p in base.iterdir()) == ["2026-11", "notes"]


async def test_rollover_deletes_previous_month(
    hass, media_dir, coordinator, hass_client, frozen_time, hass_admin_user
):
    client = await hass_client()
    response = await client.post("/api/chore_nag/photo", data=_form(JPEG))
    photo_id = (await response.json())["photo_id"]
    assert (media_dir / "chore_nag" / photo_id).exists()
    new_month = datetime(2026, 11, 30, 23, 0, tzinfo=UTC)  # Dec 1 00:00 Europe/Rome
    frozen_time.move_to(new_month)
    async_fire_time_changed(hass, new_month)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert coordinator.house.state.scores.month == "2026-12"
    assert not (media_dir / "chore_nag" / "2026-11").exists()
    # Fresh token: the fixture's one expired while time moved on.
    refresh = await hass.auth.async_create_refresh_token(hass_admin_user, CLIENT_ID)
    client = await hass_client(hass.auth.async_create_access_token(refresh))
    response = await client.get(f"/api/chore_nag/photo/{photo_id}")
    assert response.status == 404


async def test_setup_cleans_old_months(hass, media_dir, setup_ha, config_entry):
    old = media_dir / "chore_nag" / "2026-10"
    old.mkdir(parents=True)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    assert not old.exists()
