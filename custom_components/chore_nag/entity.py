"""Shared entity base for chore-nag."""

from __future__ import annotations

from homeassistant.helpers.entity import Entity

from .coordinator import ChoreNagCoordinator


def person_slug(pid: str) -> str:
    """Object id of a person entity: person.ann -> ann."""
    return pid.split(".", 1)[-1]


class ChoreNagEntity(Entity):
    """Entity that refreshes whenever the coordinator changes."""

    _attr_should_poll = False

    def __init__(self, coordinator: ChoreNagCoordinator) -> None:
        self.coordinator = coordinator

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.coordinator.add_listener(self._handle_change))

    def _handle_change(self) -> None:
        self.async_write_ha_state()


class ParticipantEntity(ChoreNagEntity):
    """Entity bound to one participant."""

    def __init__(self, coordinator: ChoreNagCoordinator, pid: str, key: str, label: str) -> None:
        super().__init__(coordinator)
        self.pid = pid
        slug = person_slug(pid)
        self.entity_id = f"{self.platform_domain}.{slug}_chore_{key}"
        self._attr_unique_id = f"{coordinator.entry.entry_id}_{pid}_{key}"
        participant = coordinator.house.state.participants.get(pid)
        name = participant.name if participant else slug
        self._attr_name = f"{name} chore {label}"

    platform_domain: str = ""
