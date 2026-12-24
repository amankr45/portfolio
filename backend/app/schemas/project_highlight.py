"""
Project Highlight Schemas
"""

from pydantic import BaseModel, ConfigDict, Field


class ProjectHighlightCreate(BaseModel):
    """
    Request schema.
    """

    highlight: str = Field(
        min_length=1,
        max_length=500,
    )


class ProjectHighlightResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    highlight: str

    model_config = ConfigDict(
        from_attributes=True,
    )
