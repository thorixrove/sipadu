import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AllowPasswordChange } from './decorators/allow-password-change.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { AuthUser } from './types/auth-user.type';

@Controller('auth')
export class AuthController {
    constructor(private readonly auth: AuthService) { }

    // Maksimal 5 percobaan login per menit per IP.
    @Public()
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @Post('login')
    @HttpCode(200)
    login(@Body() dto: LoginDto) {
        return this.auth.login(dto);
    }

    @AllowPasswordChange()
    @Get('me')
    me(@CurrentUser() user: AuthUser) {
        return this.auth.getProfile(user.id);
    }

    @AllowPasswordChange()
    @Post('change-password')
    @HttpCode(200)
    changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
        return this.auth.changePassword(user.id, dto);
    }
}