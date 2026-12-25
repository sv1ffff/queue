'use client';

import { ApolloProvider } from '@apollo/client';
import { useState } from 'react';
import { getApolloClient } from '@/lib/apollo';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => getApolloClient());
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
