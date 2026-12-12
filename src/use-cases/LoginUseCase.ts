import type { UserRepository } from "../domain/repositories/Repositories.js";
import type { PasswordHasher } from "../domain/services/PasswordHasher.js";
import type { TokenService } from "../domain/services/TokenService.js";
import type { LoginInputDTO, LoginOutputDTO } from "./dto/AuthDTOs.js";

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly tokenService: TokenService,
    private readonly passwordHasher: PasswordHasher
  ) { }

  async execute(input: LoginInputDTO): Promise<LoginOutputDTO> {
    const user = await this.userRepository.findByEmail(input.email);

    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const isPasswordValid = await this.passwordHasher.compare(input.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new Error('Invalid email or password.');
    }

    const token = this.tokenService.generateToken({ userId: user.id!, email: user.email });

    return {
      token,
      user: {
        id: user.id!,
        name: user.fullname,
        email: user.email,
      },
    };
  }
}