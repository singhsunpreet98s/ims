from pydantic import BaseModel,Field

class CreateRole(BaseModel):
   name : str = Field(min_length=2, max_length=20)
   desc : str = Field(min_length=10, max_length=150)
   