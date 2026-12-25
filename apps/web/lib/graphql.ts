import { gql } from '@apollo/client';

export const SERVICES = gql`
  query Services {
    services {
      id
      name
      description
      durationMin
      priceCents
    }
  }
`;

export const PROVIDERS = gql`
  query Providers($serviceId: ID) {
    providers(serviceId: $serviceId) {
      id
      name
      title
      bio
      color
    }
  }
`;

export const AVAILABLE_SLOTS = gql`
  query Slots($providerId: ID!, $serviceId: ID!, $date: String!) {
    availableSlots(providerId: $providerId, serviceId: $serviceId, date: $date) {
      startsAt
      endsAt
      available
      reason
    }
  }
`;

export const BOOK_APPOINTMENT = gql`
  mutation Book($input: BookAppointmentInput!) {
    bookAppointment(input: $input) {
      id
      startsAt
      status
      provider {
        name
      }
      service {
        name
      }
    }
  }
`;

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      accessToken
      refreshToken
      user {
        id
        name
        email
        role
      }
    }
  }
`;

export const QUEUE_SNAPSHOT = gql`
  query Snapshot {
    queueSnapshot {
      averageServiceMin
      waiting {
        id
        position
        status
        joinedAt
        estimatedWaitMin
        customer {
          name
          phone
        }
        service {
          name
        }
      }
      inService {
        id
        status
        startedAt
        customer {
          name
        }
        service {
          name
        }
      }
      upcoming {
        id
        startsAt
        status
        customer {
          name
          phone
        }
        service {
          name
        }
        provider {
          name
        }
      }
    }
  }
`;

export const QUEUE_CHANGED = gql`
  subscription QueueChanged {
    queueChanged {
      type
      at
      snapshot {
        averageServiceMin
        waiting {
          id
          position
          status
          estimatedWaitMin
          customer {
            name
            phone
          }
          service {
            name
          }
        }
        inService {
          id
          status
          customer {
            name
          }
          service {
            name
          }
        }
        upcoming {
          id
          startsAt
          status
          customer {
            name
            phone
          }
          service {
            name
          }
          provider {
            name
          }
        }
      }
    }
  }
`;

export const CALL_NEXT = gql`
  mutation CallNext {
    callNext {
      id
    }
  }
`;

export const START_ENTRY = gql`
  mutation Start($id: ID!) {
    startQueueEntry(id: $id) {
      id
    }
  }
`;

export const COMPLETE_ENTRY = gql`
  mutation Complete($id: ID!) {
    completeQueueEntry(id: $id) {
      id
    }
  }
`;

export const COMPLETE_APPOINTMENT = gql`
  mutation CompleteAppointment($id: ID!) {
    completeAppointment(id: $id) {
      id
    }
  }
`;
