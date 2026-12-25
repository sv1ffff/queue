import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ProvidersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(serviceId?: string) {
    return this.prisma.provider.findMany({
      where: {
        active: true,
        ...(serviceId ? { services: { some: { serviceId } } } : {}),
      },
      include: { services: { include: { service: true } } },
      orderBy: { name: 'asc' },
    });
  }
}
