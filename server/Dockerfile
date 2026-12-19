# syntax=docker/dockerfile:1
# Build context: thư mục gốc repo →  docker build -f server/Dockerfile .

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore trước (cache layer theo csproj)
COPY server/Directory.Build.props server/.editorconfig server/VinFast.slnx server/
COPY server/VinFast.Domain/VinFast.Domain.csproj server/VinFast.Domain/
COPY server/VinFast.Application/VinFast.Application.csproj server/VinFast.Application/
COPY server/VinFast.Infrastructure/VinFast.Infrastructure.csproj server/VinFast.Infrastructure/
COPY server/VinFast.Api/VinFast.Api.csproj server/VinFast.Api/
RUN dotnet restore server/VinFast.Api/VinFast.Api.csproj

COPY server/ server/
RUN dotnet publish server/VinFast.Api/VinFast.Api.csproj \
    -c Release -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_NOLOGO=true
COPY --from=build /app/publish .

# User không phải root có sẵn trong image .NET (UID 1654)
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "VinFast.Api.dll"]
