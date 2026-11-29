"""The chore-nag integration."""

from __future__ import annotations

import hashlib
from pathlib import Path

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.components.panel_custom import async_register_panel
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.util.hass_dict import HassKey

from .const import DOMAIN, PANEL_URL, STATIC_URL
from .coordinator import ChoreNagCoordinator, noop
from .photos import PhotoUploadView, PhotoView
from .debug import async_register_debug, async_register_debug_services, async_remove_debug_services
from .services import async_register_services, async_remove_services
from .websocket import async_register_websocket

PLATFORMS = [Platform.SELECT, Platform.SENSOR, Platform.TODO]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

PANEL_MODULE = f"{STATIC_URL}/chore-nag-panel.js"
CARD_MODULE = f"{STATIC_URL}/chore-nag-card.js"
DIST_DIR = Path(__file__).parent / "frontend" / "dist"

_DATA_HTTP_READY: HassKey[bool] = HassKey(f"{DOMAIN}_http_ready")
_DATA_MODULE_URLS: HassKey[dict[str, str]] = HassKey(f"{DOMAIN}_module_urls")


def _versioned(url: str) -> str:
    """`url?v=<content hash>` so browsers and the Companion app webview never run a stale bundle."""
    try:
        digest = hashlib.sha256((DIST_DIR / url.rsplit("/", 1)[1]).read_bytes()).hexdigest()[:10]
    except OSError:
        return url
    return f"{url}?v={digest}"


async def _async_module_urls(hass: HomeAssistant) -> dict[str, str]:
    if _DATA_MODULE_URLS not in hass.data:
        hass.data[_DATA_MODULE_URLS] = await hass.async_add_executor_job(
            lambda: {u: _versioned(u) for u in (PANEL_MODULE, CARD_MODULE)}
        )
    return hass.data[_DATA_MODULE_URLS]

type ChoreNagConfigEntry = ConfigEntry[ChoreNagCoordinator]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register things that live for the whole HA run: websocket commands, views, static files."""
    async_register_websocket(hass)
    async_register_debug(hass)
    await _async_register_http(hass)
    return True


async def _async_register_http(hass: HomeAssistant) -> None:
    # Views and static paths cannot be unregistered, so register them once.
    if hass.data.get(_DATA_HTTP_READY):
        return
    hass.data[_DATA_HTTP_READY] = True
    hass.http.register_view(PhotoUploadView())
    hass.http.register_view(PhotoView())
    await hass.async_add_executor_job(lambda: DIST_DIR.mkdir(parents=True, exist_ok=True))
    await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(DIST_DIR), cache_headers=False)])


async def async_setup_entry(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> bool:
    """Set up chore-nag from a config entry."""
    coordinator = ChoreNagCoordinator(hass, entry)
    entry.runtime_data = coordinator
    await coordinator.async_setup()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_register_services(hass)
    async_register_debug_services(hass)

    urls = await _async_module_urls(hass)
    await async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="chore-nag-panel",
        module_url=urls[PANEL_MODULE],
        sidebar_title="Chores",
        sidebar_icon="mdi:broom",
        require_admin=False,
    )
    frontend.add_extra_js_url(hass, urls[CARD_MODULE])

    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> bool:
    """Unload a config entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    await entry.runtime_data.async_unload()
    async_remove_services(hass)
    async_remove_debug_services(hass)
    frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    frontend.remove_extra_js_url(hass, hass.data[_DATA_MODULE_URLS][CARD_MODULE])
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> None:
    """Reload when the participant set changes (entities change); otherwise apply in place."""
    coordinator = entry.runtime_data
    if sorted(coordinator.participant_ids()) != sorted(coordinator.house.state.participants):
        await hass.config_entries.async_reload(entry.entry_id)
        return
    coordinator.apply_options()
    await coordinator.async_run(noop)
