using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using VinFast.Application.Services;

namespace VinFast.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, ServiceLifetime.Singleton);
        services.AddScoped<CarService>();
        services.AddScoped<QuoteService>();
        services.AddScoped<RegistrationService>();
        return services;
    }
}
