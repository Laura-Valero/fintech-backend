#Etapas: Build y Run
# build 

    #imagen de la página de docker hu
    FROM node:24-alpine AS builder 

    #instalar el pnpm 
RUN npm i -g pnpm@12.4.1

    #WORKDIR: Cree una carpeta dentro del sist operativo node alpine y cree una carpeta app y muévase a esa carpeta --> Carpeta de trabajo
WORKDIR /app
    #empiece a pasar los archivos que se tienen acá pasensen al contenedor
        #Guarde el pakage, el pnpm y el workspace (Si permitimos o no los builds dentro de la app)
        #coja los tres archivos acá que están en la máquina local y coloquelos dentro del contenedor 

#Configuración de prisma
COPY prisma.config.ts ./

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./ 
    
#carpeta prisma que está en la raíz copiela dentro del espacio de trabajo prisma
COPY prisma ./prisma

#Descargue todas las dependencias que están definidas y cuales son los permisos que se tienen de cada uno y los compile
RUN pnpm install --frozen-lockfile
    
#Copia todos os archivos que se tienen y los pasa al contenedor
COPY . . 

#Ejecución de Prisma (se usa una DATABASE_URL temporal solo para generar el cliente sin exponer credenciales reales)
RUN DATABASE_URL="postgresql://user:password@localhost:5432/fintech_db" pnpm exec prisma generate

RUN pnpm build


# RUN
FROM node:24-alpine AS runner

RUN npm i -g pnpm@12.4.1

ENV NODE_ENV=production

    #Cree una carpeta llamada /app en mi ambiente local
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./

# Instala únicamente las dependencias de producción de forma limpia en el contenedor final
RUN pnpm install --prod --frozen-lockfile

# Copia el cliente de Prisma generado desde builder (por si se guarda dentro de node_modules o src/generated)
COPY --from=builder /app/dist ./dist

    #Exponga el puerto 3000 (Donde scorre el servidor)
EXPOSE 3000

    #Ejecutar un comando que aparece en dist, ejecuta el servidor
CMD ["node", "dist/server.js"]