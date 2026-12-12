export abstract class DomainError extends Error{ 
    //Clase abstracta: No puedo crear objetos a partir de esta clase
    //Hereda de la clase error
    //Para decir ue una clase es publica, se usa export (uede ser usado por elementos externos)
    constructor(message: string){ //método constructor
        super(message);//super es clase padre (constructor le envía un mns de cual error ocurrió)
        this.name = this.constructor.name; //name es elemento de la clase hija, tipo de dato (atributo)
        Error.captureStackTrace(this, this.constructor);
    }
}

export class InvalidPropValueError extends DomainError{ }
    //Validar que los datos que llegan a las funciones sean válidos (validación de campos de las entidades cuando el valor del campo no sea definido al crear una instancia) 
        //Sino lanza un error
        //Cuando se crea el objeto, si hay agún tipo que no cumple la invariante que se definió (regla que sí o sí se tená que cumplir en la lógica del negocio)