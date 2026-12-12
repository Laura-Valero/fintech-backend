import {InvalidPropValueError} from "../exceptions/DomainError.js";
export interface userProps {
    //Interfaces se pueden crear con los tipos de datos 
        //interfaces se usan para definir los tipos de datos sin inicializarlos (abstracta)
    id?: string; //opcional ya que al crearlo no pide el ID
    email: string;
    passwordHash: string;
    fullname: string;
    createdAt: Date;
}

export class User {
    private readonly props: userProps;
    //props: atributo de clase de tipo userprops (Guara la info que tiene que ver con el usuario)
    //Se definen las propiedades privadas para la clase 
    //En ts se deben inicializar las variables en el constructor

    private constructor(props: userProps){
        this.props = props;
        //Los datos que vienen se le asignan al tributo props
        //private para que se pueda usar el factory method (El único método que pueda instanciar / crear un objeto de este tipo)
    }
    
    //Factory method: Método que es capaz de construirr u objeto
        //Función a la que se le dan unos parametros y hace una transformación /operación sobre ellos y devuelve un objeto
    public static create(props: userProps): User {
        
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(props.email))){
        throw new InvalidPropValueError(`el formato del correo es invalido: ${props.email}`); //Generar una excepción de que el usuario no es valido
        //Cadena tipo correo debe empezar con un caracter, cualquier cosa má de una vez, @, otro caracter, más de una vez, luego, caracteres más de una vez
    }

        return new User(props);
    }
    //Getter: Para que desde usuario se puedan leer los atriburtos 
    get id(): string | undefined{return this.props.id; } //User Id
    get email(): string {return this.props.email; }
    get passwordHash(): string {return this.props.passwordHash; }
    get fullname(): string {return this.props.fullname; }
    get createdAt(): Date {return this.props.createdAt; }
        //Al tener un usuario A, se quiere consultar: NombreAtributo.get

    //set
    set id(value: string) {this.props.id = value; } //user.id = "hola";
    
    //Si se quiere cambiar el valor de un atributo, no se debe usar un setter sino un método entre la clase para modificarlo
}