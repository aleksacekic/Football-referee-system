# Jedan paket za server: Vite build stranica i API koji ih isporucuje sa iste adrese.
# Pravljenje: docker build -t footballref FootballRef

FROM node:24-alpine AS frontend
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY backend/FootballRef.Api/FootballRef.Api.csproj ./
RUN dotnet restore
COPY backend/FootballRef.Api/ ./
RUN dotnet publish -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app ./
COPY --from=frontend /src/dist ./wwwroot
# Prava adresa korisnika i HTTPS stizu od proxy-ja u X-Forwarded zaglavljima.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "FootballRef.Api.dll"]
