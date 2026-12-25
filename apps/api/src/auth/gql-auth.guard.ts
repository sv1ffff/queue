import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from './roles.decorator';
import { JwtPayload } from './auth.service';

/**
 * Reads the bearer token from the HTTP request, or from the graphql-ws
 * connectionParams for subscriptions, and enforces @Roles() when present.
 */
@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const gqlCtx = GqlExecutionContext.create(context);
    const ctx = gqlCtx.getContext();
    const token =
      this.fromHeader(ctx?.req?.headers?.authorization) ??
      this.fromHeader(ctx?.extra?.connectionParams?.Authorization) ??
      this.fromHeader(ctx?.extra?.connectionParams?.authorization);

    if (!token) throw new UnauthorizedException('Sign in required');

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret: process.env.JWT_ACCESS_SECRET });
    } catch {
      throw new UnauthorizedException('Session expired, sign in again');
    }

    ctx.user = payload;

    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (roles?.length && !roles.includes(payload.role)) {
      throw new UnauthorizedException('You do not have access to this');
    }

    return true;
  }

  private fromHeader(value?: string): string | undefined {
    if (!value) return undefined;
    return value.startsWith('Bearer ') ? value.slice(7) : value;
  }
}
