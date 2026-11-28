"""The chore-nag integration."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .coordinator import ChoreNagCoordinator, noop
from .services import async_register_services, async_remove_services

PLATFORMS = [Platform.SELECT, Platform.SENSOR, Platform.TODO]

type ChoreNagConfigEntry = ConfigEntry[ChoreNagCoordinator]


async def async_setup_entry(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> bool:
    """Set up chore-nag from a config entry."""
    coordinator = ChoreNagCoordinator(hass, entry)
    entry.runtime_data = coordinator
    await coordinator.async_setup()
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_register_services(hass)
    entry.async_on_unload(entry.add_update_listener(_async_options_updated))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> bool:
    """Unload a config entry."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    await entry.runtime_data.async_unload()
    async_remove_services(hass)
    return True


async def _async_options_updated(hass: HomeAssistant, entry: ChoreNagConfigEntry) -> None:
    """Reload when the participant set changes (entities change); otherwise apply in place."""
    coordinator = entry.runtime_data
    if sorted(coordinator.participant_ids()) != sorted(coordinator.house.state.participants):
        await hass.config_entries.async_reload(entry.entry_id)
        return
    coordinator.apply_options()
    await coordinator.async_run(noop)
