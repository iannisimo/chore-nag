"""Photo proof: upload/serve views and monthly cleanup.

Photos live in <media>/chore_nag/<YYYY-MM>/<uuid hex>.<ext>.
"""

from __future__ import annotations

import logging
from pathlib import Path
import re
import shutil
from uuid import uuid4

from aiohttp import BodyPartReader, web

from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.helpers.http import KEY_HASS
from homeassistant.util import dt as dt_util

from .const import PHOTO_MONTH_RE, PHOTO_NAME_RE
from .core import month_key

_LOGGER = logging.getLogger(__name__)

MAX_PHOTO_BYTES = 10 * 1024 * 1024
CONTENT_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic"}
_EXT_TYPES = {ext: ctype for ctype, ext in CONTENT_TYPES.items()}
_MONTH = re.compile(PHOTO_MONTH_RE)
_NAME = re.compile(PHOTO_NAME_RE)
_CHUNK = 64 * 1024


def photos_root(hass: HomeAssistant) -> Path:
    return Path(hass.config.media_dirs.get("local", hass.config.path("media"))) / "chore_nag"


class PhotoUploadView(HomeAssistantView):
    """POST multipart/form-data with field `file` -> {"photo_id": "<YYYY-MM>/<uuid>.<ext>"}."""

    url = "/api/chore_nag/photo"
    name = "api:chore_nag:photo_upload"
    requires_auth = True

    async def post(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        if request.content_length is not None and request.content_length > MAX_PHOTO_BYTES + _CHUNK:
            return self.json_message("Photo too large (max 10 MB)", 413)
        try:
            reader = await request.multipart()
        except (AssertionError, ValueError, KeyError):
            return self.json_message("Expected multipart/form-data", 400)

        part = await reader.next()
        while part is not None and not (isinstance(part, BodyPartReader) and part.name == "file"):
            part = await reader.next()
        if part is None:
            return self.json_message("Missing form field 'file'", 400)

        content_type = (part.headers.get("Content-Type") or "").split(";")[0].strip().lower()
        ext = CONTENT_TYPES.get(content_type)
        if ext is None:
            return self.json_message("Unsupported image type", 415)

        data = bytearray()
        while chunk := await part.read_chunk(_CHUNK):
            data.extend(chunk)
            if len(data) > MAX_PHOTO_BYTES:
                return self.json_message("Photo too large (max 10 MB)", 413)

        month = month_key(dt_util.utcnow(), dt_util.get_default_time_zone())
        name = f"{uuid4().hex}.{ext}"
        target = photos_root(hass) / month / name
        await hass.async_add_executor_job(_write, target, bytes(data))
        return self.json({"photo_id": f"{month}/{name}"})


def _write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


class PhotoView(HomeAssistantView):
    """GET a stored photo. Malformed ids or missing files -> 404."""

    url = "/api/chore_nag/photo/{month}/{name}"
    name = "api:chore_nag:photo"
    requires_auth = True

    async def get(self, request: web.Request, month: str, name: str) -> web.StreamResponse:
        hass = request.app[KEY_HASS]
        if not _MONTH.fullmatch(month) or not _NAME.fullmatch(name):
            raise web.HTTPNotFound
        root = photos_root(hass)
        path = root / month / name
        if not await hass.async_add_executor_job(_is_file_within, path, root):
            raise web.HTTPNotFound
        ext = name.rsplit(".", 1)[1]
        return web.FileResponse(path, headers={"Content-Type": _EXT_TYPES[ext], "Cache-Control": "private, max-age=3600"})


def _is_file_within(path: Path, root: Path) -> bool:
    try:
        resolved = path.resolve(strict=True)
        return resolved.is_file() and resolved.is_relative_to(root.resolve())
    except (OSError, RuntimeError):
        return False


async def async_cleanup_photos(hass: HomeAssistant, keep_month: str) -> None:
    """Delete every month directory except keep_month."""
    root = photos_root(hass)
    await hass.async_add_executor_job(_cleanup, root, keep_month)


def _cleanup(root: Path, keep_month: str) -> None:
    if not root.is_dir():
        return
    for child in root.iterdir():
        if child.is_dir() and not child.is_symlink() and _MONTH.fullmatch(child.name) and child.name != keep_month:
            try:
                shutil.rmtree(child)
            except OSError as err:
                _LOGGER.warning("chore-nag could not delete old photos in %s: %s", child, err)
