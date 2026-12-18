import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { createStore } from './state.js';

export function realStore(tableName) {
  return createStore(DynamoDBDocumentClient.from(new DynamoDBClient({})), tableName);
}
