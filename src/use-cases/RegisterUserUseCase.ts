import type { UserRepository } from "../domain/repositories/Repositories.js";
import { User } from "../domain/entities/User.js";
import type { PasswordHasher } from "../domain/services/PasswordHasher.js";
import type { RegisterUserInputDTO, RegisterUserOutputDTO } from "./dto/AuthDTOs.js";

//Las capas de arriba solo hablan hacia abajo

export class RegisterUserUseCase {
    constructor(
        private readonly userRepository: UserRepository,
        private readonly passwordHasher: PasswordHasher) {}

    async execute(input: RegisterUserInputDTO): Promise<RegisterUserOutputDTO> {
        if (!input || !input.email) {
            throw new Error("Los datos de registro (email, name, password) son obligatorios");
        }

        const existingUser = await this.userRepository.findByEmail(input.email); //extraer el email desde aquí

        if(existingUser){
            throw new Error(`Ya existe un usuario co este correo electrónico: ${input.email}`)
        }

        // 1. Encriptar password
        const passwordHash = await this.passwordHasher.hash(input.password);

        //2. Guardar usuario
        const user = await this.userRepository.save(User.create({
            fullname: input.name, 
            email: input.email,
            passwordHash: passwordHash, //coja el password y páselo tal cual
            createdAt: new Date()
        })); //Preparar la creación del usuario

        //3. Devolver el DTO con la información 
        return {
            id: user.id!, //Viene el resultado
            name: user.fullname,
            email: user.email,
            createdAt: user.createdAt
        };
        //Se puede crear un mapper entre DTOs y entities entre los casos de uso para que cada capa sea independiente
    }
}