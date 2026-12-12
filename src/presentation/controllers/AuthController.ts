import type { Request, Response, NextFunction } from "express";
import { RegisterUserUseCase } from "../../use-cases/RegisterUserUseCase.js";
import type { LoginUseCase } from "../../use-cases/LoginUseCase.js";
//Publicar el servicio rest se hace con una biblioteca llamada express que permite a partir de código javascript generar un servicio web o publicar en un servicio web los endpoints co los métodos que se definan acá

export class AuthController {
    //publicar las funciones u operaciones que se van a publicar al mundo (internet) 

    constructor(  //Decir los elementos de dominio o casos de uso con los que se va a estar trabajando 
        private readonly registerUserUseCase: RegisterUserUseCase,
        private readonly loginUseCase: LoginUseCase
    ){}

    //método para registrar 
    register = async (req: Request, res: Response, next: NextFunction): Promise<void> => { //En TS la palabra function ya no es necesaria, solo se coloca el nombre y el paréntisis y la implementacion {}
        //función con los elementos o los parámetros de express
        try { //Llamar al caso de uso de registrar usuarios
            const result = await this.registerUserUseCase.execute(req.body); //RegisterInputDT es el cuerpo de la petición
            res.status(201).json({//Si todo sale bien
                status: 'success', //Formato /estándar de respuesta a devolver
                data: result //Lo que devuelve el caso de uso se recibe en este result
            });
        } catch (error){ //Error al intentar procesar la info, captura la excepción acá y la lanza al siguiente método que las va a procesar
            next(error); //next envía el error
        }
    };

    //método para iniciar sesión
    login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try { //Llamar al caso de uso de iniciar sesión
            const result = await this.loginUseCase.execute(req.body); //LoginInputDTO es el cuerpo de la petición
            res.status(200).json({ //Si todo sale bien devuelve 200 OK con el token y el usuario
                status: 'success',
                data: result
            });
        } catch (error) { //Error al intentar iniciar sesión (ej. credenciales inválidas)
            next(error);
        }
    };
}