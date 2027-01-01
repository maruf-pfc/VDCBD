# Stage 1: Build & Restore
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy solution and all projects for optimized layer caching
COPY ["VDCBD.slnx", "./"]
COPY ["VDCBD.Domain/VDCBD.Domain.csproj", "VDCBD.Domain/"]
COPY ["VDCBD.Application/VDCBD.Application.csproj", "VDCBD.Application/"]
COPY ["VDCBD.Infrastructure/VDCBD.Infrastructure.csproj", "VDCBD.Infrastructure/"]
COPY ["VDCBD.API/VDCBD.API.csproj", "VDCBD.API/"]
COPY ["VDCBD.Tests/VDCBD.Tests.csproj", "VDCBD.Tests/"]

RUN dotnet restore "VDCBD.slnx"

# Copy full source tree and build in Release mode
COPY . .
WORKDIR "/src/VDCBD.API"
RUN dotnet build "VDCBD.API.csproj" -c Release -o /app/build

# Publish output files
FROM build AS publish
RUN dotnet publish "VDCBD.API.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: Clean Runtime Image
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=publish /app/publish .

# Expose port and configure environment URLs (supports both Coolify 8080 and 5240)
ENV ASPNETCORE_URLS=http://+:8080;http://+:5240
ENV ASPNETCORE_ENVIRONMENT=Production
RUN mkdir -p /app/logs && chown -R $APP_UID:$APP_UID /app
USER $APP_UID
EXPOSE 8080
EXPOSE 5240

ENTRYPOINT ["dotnet", "VDCBD.API.dll"]
