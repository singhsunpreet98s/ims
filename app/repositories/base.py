from sqlalchemy import select,func
from sqlalchemy.ext.asyncio import AsyncSession

class BaseRepository[ModelT]:
      def __init__(self,model:type[ModelT], session: AsyncSession):
         self.session = session
         self.model = model   
   
      async def get_by_id(self, id: int) -> ModelT | None:
         return await self.session.get(self.model,id);

      async def get_all(self) -> list[ModelT]:
         result = await self.session.scalars(select(self.model))
         return result.all()
   
      async def create(self, instance: ModelT) -> ModelT:
         self.session.add(instance)
         await self.session.commit()
         await self.session.refresh(instance)
         return instance
   
      async def update(self, instance: ModelT) -> ModelT:
         await self.session.commit()
         await self.session.refresh(instance)
         return instance
   
      async def delete(self, instance: ModelT) -> None:
         await self.session.delete(instance)
         await self.session.commit()