"""Contracts for the local MasterPilot research pipeline.

The predictive models and dataset assembly are implemented at Sprint 10.
"""
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

class Measurement(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source: Literal["measured", "declared", "estimated", "unknown"]
    value: Annotated[float, Field(ge=0, allow_inf_nan=False)] | None

    def model_post_init(self, __context: object) -> None:
        if (self.source == "unknown") != (self.value is None):
            raise ValueError("Unknown measurements have no numeric value.")

