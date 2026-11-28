"""Per-participant availability select."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity

from . import ChoreNagConfigEntry
from .const import AVAILABLE, CONF_AVAILABILITY_OPTIONS
from .entity import ParticipantEntity


async def async_setup_entry(
    hass: HomeAssistant, entry: ChoreNagConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    coordinator = entry.runtime_data
    async_add_entities(AvailabilitySelect(coordinator, pid) for pid in coordinator.participant_ids())


class AvailabilitySelect(ParticipantEntity, SelectEntity, RestoreEntity):
    """Whether chore-nag may nag this participant. Set by the user's own automations."""

    platform_domain = "select"
    _attr_icon = "mdi:account-clock"

    def __init__(self, coordinator, pid: str) -> None:
        super().__init__(coordinator, pid, "availability", "availability")

    @property
    def options(self) -> list[str]:
        return list(self.coordinator.options[CONF_AVAILABILITY_OPTIONS])

    @property
    def current_option(self) -> str | None:
        value = self.coordinator.availability(self.pid)
        return value if value in self.options else AVAILABLE

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last is not None and last.state in self.options:
            self.coordinator.set_availability(self.pid, last.state)

    async def async_select_option(self, option: str) -> None:
        self.coordinator.set_availability(self.pid, option)
        self.async_write_ha_state()
