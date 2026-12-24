"""
Project Technology Schemas
"""

from pydantic import BaseModel, ConfigDict, Field


class ProjectTechnologyCreate(BaseModel):
    """
    Request schema.
    """

    technology: str = Field(
        min_length=1,
        max_length=100,
    )


class ProjectTechnologyResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    technology: str

    model_config = ConfigDict(
        from_attributes=True,
    )
