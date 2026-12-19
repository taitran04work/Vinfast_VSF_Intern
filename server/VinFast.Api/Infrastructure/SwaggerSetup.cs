using System.Reflection;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace VinFast.Api.Infrastructure;

public static class SwaggerSetup
{
    private const string ApiKeySchemeId = "ApiKey";

    public static IServiceCollection AddVinFastSwagger(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(c =>
        {
            c.SwaggerDoc("v1", new OpenApiInfo
            {
                Title = "VinFast API",
                Version = "v1",
                Description = "API cho website VinFast: mẫu xe, báo giá, đăng ký lái thử / đặt cọc.",
            });

            c.AddSecurityDefinition(ApiKeySchemeId, new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.ApiKey,
                In = ParameterLocation.Header,
                Name = ApiKeyAuthorizationFilter.HeaderName,
                Description = "Khóa quản trị cho GET /api/registrations",
            });

            c.OperationFilter<ApiKeyOperationFilter>();

            var xmlPath = Path.Combine(AppContext.BaseDirectory, $"{Assembly.GetExecutingAssembly().GetName().Name}.xml");
            if (File.Exists(xmlPath))
            {
                c.IncludeXmlComments(xmlPath);
            }
        });

        return services;
    }

    private sealed class ApiKeyOperationFilter : IOperationFilter
    {
        public void Apply(OpenApiOperation operation, OperationFilterContext context)
        {
            if (context.ApiDescription.ActionDescriptor is not ControllerActionDescriptor action
                || action.MethodInfo.GetCustomAttribute<RequireApiKeyAttribute>() is null)
            {
                return;
            }

            operation.Security ??= [];
            operation.Security.Add(new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference(ApiKeySchemeId, context.Document)] = [],
            });
        }
    }
}
