"""To-do list of currently due chores."""

from __future__ import annotations

from homeassistant.components.todo import TodoItem, TodoItemStatus, TodoListEntity, TodoListEntityFeature
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from . import ChoreNagConfigEntry
from .coordinator import ChoreNagCoordinator
from .core import ChoreNagError
from .entity import ChoreNagEntity

NOT_PARTICIPANT = "You are not a chore-nag participant"


async def async_setup_entry(
    hass: HomeAssistant, entry: ChoreNagConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    async_add_entities([DueChoresTodo(entry.runtime_data)])


class DueChoresTodo(ChoreNagEntity, TodoListEntity):
    """Due chores; marking one completed credits the calling user."""

    _attr_supported_features = TodoListEntityFeature.UPDATE_TODO_ITEM
    _attr_icon = "mdi:broom"

    def __init__(self, coordinator: ChoreNagCoordinator) -> None:
        super().__init__(coordinator)
        self.entity_id = "todo.chore_nag"
        self._attr_unique_id = f"{coordinator.entry.entry_id}_todo"
        self._attr_name = "chore-nag"

    @property
    def todo_items(self) -> list[TodoItem]:
        chores = [c for c in self.coordinator.house.state.chores.values() if c.status == "due"]
        chores.sort(key=lambda c: (c.due_at is None, c.due_at, c.name))
        return [
            TodoItem(
                uid=c.id,
                summary=c.name,
                status=TodoItemStatus.NEEDS_ACTION,
                due=dt_util.as_local(c.due_at) if c.due_at else None,
            )
            for c in chores
        ]

    async def async_update_todo_item(self, item: TodoItem) -> None:
        if item.status != TodoItemStatus.COMPLETED:
            return
        user_id = self._context.user_id if self._context else None
        actor = self.coordinator.actor_for_user(user_id)
        if actor is None:
            raise ServiceValidationError(NOT_PARTICIPANT)
        chore_id = item.uid

        def op(house, now):
            # A timed chore is ticked off by stopping its timer, if you're on it.
            timer = house.chore_timer(chore_id)
            if timer is not None and actor in timer.members:
                return house.stop_timer(actor, timer.id, now)
            return house.complete(actor, chore_id, now)

        try:
            await self.coordinator.async_run(op)
        except ChoreNagError as err:
            raise ServiceValidationError(str(err) or type(err).__name__) from err
