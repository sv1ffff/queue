'use client';

import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/graphql';

export const getToken = () =>
  typeof window === 'undefined' ? null : window.localStorage.getItem('queue.token');

export function setToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem('queue.token', token);
  else window.localStorage.removeItem('queue.token');
}

let client: ApolloClient<unknown> | null = null;

export function getApolloClient(): ApolloClient<unknown> {
  if (client) return client;

  const httpLink = new HttpLink({
    uri: API_URL,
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
      url: API_URL.replace(/^http/, 'ws'),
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

  client = new ApolloClient({ link, cache: new InMemoryCache() });
  return client;
}
