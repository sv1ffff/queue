'use client';

import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';

const httpUri = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/graphql';
const wsUri = httpUri.replace(/^http/, 'ws');

export function createApolloClient(getToken: () => string | null) {
  const httpLink = new HttpLink({
    uri: httpUri,
    fetch: (input, init) => {
      const token = getToken();
      return fetch(input, {
        ...init,
        headers: { ...(init?.headers ?? {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      });
    },
  });

  const wsLink = new GraphQLWsLink(
    createClient({
      url: wsUri,
      connectionParams: () => {
        const token = getToken();
        return token ? { Authorization: `Bearer ${token}` } : {};
      },
      retryAttempts: 5,
    }),
  );

  const link = split(
    ({ query }) => {
      const definition = getMainDefinition(query);
      return definition.kind === 'OperationDefinition' && definition.operation === 'subscription';
    },
    wsLink,
    httpLink,
  );

  return new ApolloClient({ link, cache: new InMemoryCache() });
}
