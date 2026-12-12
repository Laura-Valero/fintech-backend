//Inicializador que va a levantar el servidor, como lenavtar el servidor utilizando express 
import { createApp } from "./presentation/app.js";

const app = createApp();  //La función que se hizo en presentation se va a llamar 

app.listen(3000, () => {
    console.log("DATABASE_URL", process.env["DATABASE_URL"]);
    console.log('Aplicación ejecutánose exitosamente en http://localhost:3000');
}); //escuchando por el puerto 3000