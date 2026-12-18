import { GetCommand, PutCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

export function decide(cls, state) {
  if (state?.status === 'registered') return 'skip';
  if (cls.spots === 0) return state ? 'clear' : 'skip';
  if (!state) return 'notify';
  return cls.spots > state.spots ? 'notify' : 'skip';
}

export function createStore(client, TableName) {
  return {
    async get(id) {
      const { Item } = await client.send(new GetCommand({ TableName, Key: { id } }));
      return Item;
    },
    async markNotified(cls) {
      const ttl = Math.floor(Date.parse(cls.start) / 1000) + 86400;
      await client.send(new PutCommand({
        TableName,
        Item: { id: cls.id, status: 'notified', spots: cls.spots, ttl },
      }));
    },
    async markRegistered(id, ttl) {
      await client.send(new PutCommand({ TableName, Item: { id, status: 'registered', ttl } }));
    },
    async clear(id) {
      await client.send(new DeleteCommand({ TableName, Key: { id } }));
    },
  };
}
