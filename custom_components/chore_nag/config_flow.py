"""Config and options flows for chore-nag."""

from __future__ import annotations

import copy
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    AVAILABLE,
    CONF_AVAILABILITY_OPTIONS,
    CONF_MIN_GAP,
    CONF_NAG_CHANCE,
    CONF_NOTIFY_SERVICE,
    CONF_PARTICIPANTS,
    CONF_PERSON,
    CONF_PHOTO_BONUS,
    CONF_QUIET_END,
    CONF_QUIET_START,
    CONF_SKIP_PENALTY,
    CONF_SKIPS_IN_FEED,
    CONF_TIMER_POINTS,
    CONF_DEBUG,
    CONF_SNOOZE_MINUTES,
    CONF_SNOOZE_PENALTY,
    DEFAULT_OPTIONS,
    DOMAIN,
)

_INT_MINUTES = (CONF_MIN_GAP, CONF_SNOOZE_MINUTES)
_REMOVED_OPTIONS = ("nag_min", "nag_max")  # replaced by per-chore leeway + nag_chance
_FLOATS = (CONF_PHOTO_BONUS, CONF_SKIP_PENALTY, CONF_SNOOZE_PENALTY, CONF_TIMER_POINTS)


def _minutes(min_value: int) -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=min_value, max=1440, step=1, unit_of_measurement="min", mode=selector.NumberSelectorMode.BOX
        )
    )


def _number(min_value: float, max_value: float, step: float) -> selector.NumberSelector:
    return selector.NumberSelector(
        selector.NumberSelectorConfig(min=min_value, max=max_value, step=step, mode=selector.NumberSelectorMode.BOX)
    )


def _hhmm(value: str | None) -> str | None:
    """Normalize a TimeSelector value ("HH:MM[:SS]") to "HH:MM"."""
    if not value:
        return None
    return value[:5]


class ChoreNagConfigFlow(ConfigFlow, domain=DOMAIN):
    """Create the single chore-nag entry; participants are added via options."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_create_entry(title="chore-nag", data={}, options=copy.deepcopy(DEFAULT_OPTIONS))

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> ChoreNagOptionsFlow:
        return ChoreNagOptionsFlow()


class ChoreNagOptionsFlow(OptionsFlow):
    """Options: settings, add participant, remove participant."""

    def _options(self) -> dict[str, Any]:
        options = copy.deepcopy(DEFAULT_OPTIONS)
        options.update(copy.deepcopy(dict(self.config_entry.options)))
        return options

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["settings", "add_participant", "remove_participant"])

    async def async_step_settings(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options = self._options()
        errors: dict[str, str] = {}
        if user_input is not None:
            values = dict(user_input)
            for key in _INT_MINUTES:
                values[key] = int(values[key])
            for key in _FLOATS:
                values[key] = float(values[key])
            values[CONF_NAG_CHANCE] = int(values[CONF_NAG_CHANCE])
            values[CONF_SKIPS_IN_FEED] = bool(values.get(CONF_SKIPS_IN_FEED, False))
            values[CONF_DEBUG] = bool(values.get(CONF_DEBUG, False))
            avail = [str(v).strip() for v in values.get(CONF_AVAILABILITY_OPTIONS, []) if str(v).strip()]
            values[CONF_AVAILABILITY_OPTIONS] = list(dict.fromkeys(avail))
            if AVAILABLE not in values[CONF_AVAILABILITY_OPTIONS]:
                errors[CONF_AVAILABILITY_OPTIONS] = "need_available"
            for key in _REMOVED_OPTIONS:
                options.pop(key, None)
            if not errors:
                options.update(values)
                return self.async_create_entry(data=options)
            options.update(values)

        schema = vol.Schema(
            {
                vol.Required(CONF_NAG_CHANCE, default=options[CONF_NAG_CHANCE]): selector.NumberSelector(
                    selector.NumberSelectorConfig(
                        min=1, max=99, step=1, unit_of_measurement="%", mode=selector.NumberSelectorMode.BOX
                    )
                ),
                vol.Required(CONF_MIN_GAP, default=options[CONF_MIN_GAP]): _minutes(0),
                vol.Required(CONF_PHOTO_BONUS, default=options[CONF_PHOTO_BONUS]): _number(0, 10, 0.05),
                vol.Required(CONF_SKIP_PENALTY, default=options[CONF_SKIP_PENALTY]): _number(0, 100, 0.1),
                vol.Required(CONF_SNOOZE_PENALTY, default=options[CONF_SNOOZE_PENALTY]): _number(0, 100, 0.1),
                vol.Required(CONF_SNOOZE_MINUTES, default=options[CONF_SNOOZE_MINUTES]): _minutes(1),
                vol.Required(CONF_TIMER_POINTS, default=options[CONF_TIMER_POINTS]): _number(0, 100, 0.05),
                vol.Required(CONF_SKIPS_IN_FEED, default=options[CONF_SKIPS_IN_FEED]): selector.BooleanSelector(),
                vol.Required(CONF_DEBUG, default=options[CONF_DEBUG]): selector.BooleanSelector(),
                vol.Required(
                    CONF_AVAILABILITY_OPTIONS, default=options[CONF_AVAILABILITY_OPTIONS]
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=list(dict.fromkeys([*DEFAULT_OPTIONS[CONF_AVAILABILITY_OPTIONS], *options[CONF_AVAILABILITY_OPTIONS]])),
                        multiple=True,
                        custom_value=True,
                    )
                ),
            }
        )
        return self.async_show_form(step_id="settings", data_schema=schema, errors=errors)

    def _notify_services(self) -> list[str]:
        services = self.hass.services.async_services_for_domain("notify")
        return sorted(f"notify.{name}" for name in services if name.startswith("mobile_app_"))

    async def async_step_add_participant(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options = self._options()
        errors: dict[str, str] = {}
        if user_input is not None:
            person = user_input[CONF_PERSON]
            quiet_start = _hhmm(user_input.get(CONF_QUIET_START))
            quiet_end = _hhmm(user_input.get(CONF_QUIET_END))
            state = self.hass.states.get(person)
            if any(p[CONF_PERSON] == person for p in options[CONF_PARTICIPANTS]):
                errors[CONF_PERSON] = "duplicate"
            elif state is None or not state.attributes.get("user_id"):
                errors[CONF_PERSON] = "no_user"
            elif (quiet_start is None) != (quiet_end is None):
                errors["base"] = "quiet_pair"
            if not errors:
                options[CONF_PARTICIPANTS] = [
                    *options[CONF_PARTICIPANTS],
                    {
                        CONF_PERSON: person,
                        CONF_NOTIFY_SERVICE: user_input[CONF_NOTIFY_SERVICE],
                        CONF_QUIET_START: quiet_start,
                        CONF_QUIET_END: quiet_end,
                    },
                ]
                return self.async_create_entry(data=options)

        schema = vol.Schema(
            {
                vol.Required(CONF_PERSON): selector.EntitySelector(selector.EntitySelectorConfig(domain="person")),
                vol.Required(CONF_NOTIFY_SERVICE): selector.SelectSelector(
                    selector.SelectSelectorConfig(options=self._notify_services(), custom_value=True)
                ),
                vol.Optional(CONF_QUIET_START): selector.TimeSelector(),
                vol.Optional(CONF_QUIET_END): selector.TimeSelector(),
            }
        )
        if user_input is not None:
            schema = self.add_suggested_values_to_schema(schema, user_input)
        return self.async_show_form(step_id="add_participant", data_schema=schema, errors=errors)

    async def async_step_remove_participant(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options = self._options()
        current = [p[CONF_PERSON] for p in options[CONF_PARTICIPANTS]]
        if not current:
            return self.async_abort(reason="no_participants")
        if user_input is not None:
            options[CONF_PARTICIPANTS] = [p for p in options[CONF_PARTICIPANTS] if p[CONF_PERSON] != user_input[CONF_PERSON]]
            return self.async_create_entry(data=options)
        schema = vol.Schema(
            {vol.Required(CONF_PERSON): selector.SelectSelector(selector.SelectSelectorConfig(options=current))}
        )
        return self.async_show_form(step_id="remove_participant", data_schema=schema)
