from app.repositories.base import BaseRepository
from app.models.organisation_users import OrganisationUser

class OrganisationUserRepository(BaseRepository[OrganisationUser]):
    def __init__(self, AsyncSession):
        super().__init__(OrganisationUser, AsyncSession)