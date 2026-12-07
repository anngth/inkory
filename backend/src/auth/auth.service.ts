import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

// Hash of a random string, compared against when the email is unknown.
const DUMMY_HASH = bcrypt.hashSync(Math.random().toString(36), 10);

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, username } = registerDto;

    // Check if user exists (emails are normalized to lowercase by the DTO)
    const existingUser = await this.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    if (await this.usernameTaken(username)) {
      throw new ConflictException('Username is already taken');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = this.userRepository.create({
      email,
      password: hashedPassword,
      username,
    });

    await this.userRepository.save(user);

    // Generate JWT
    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Find user
    const user = await this.findByEmail(email);

    // Always run bcrypt so response time does not reveal whether the
    // account exists (user enumeration via timing).
    const isPasswordValid = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_HASH,
    );

    if (!user || !isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate JWT
    const token = this.generateToken(user);

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  private findByEmail(email: string) {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .getOne();
  }

  private async usernameTaken(username: string, exceptUserId?: string) {
    const qb = this.userRepository
      .createQueryBuilder('user')
      .where('LOWER(user.username) = LOWER(:username)', { username });
    if (exceptUserId) qb.andWhere('user.id != :exceptUserId', { exceptUserId });
    return (await qb.getCount()) > 0;
  }

  private generateToken(user: User): string {
    const payload = { sub: user.id, email: user.email, tv: user.tokenVersion ?? 0 };
    return this.jwtService.sign(payload);
  }

  /** Revoke every token issued to this user so far. */
  async revokeTokens(userId: string) {
    await this.userRepository.increment({ id: userId }, 'tokenVersion', 1);
  }

  async getUserById(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        bio: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return this.sanitizeUser(user);
  }

  private sanitizeUser(user: User) {
    const { password, tokenVersion, ...result } = user;
    return result;
  }
}
