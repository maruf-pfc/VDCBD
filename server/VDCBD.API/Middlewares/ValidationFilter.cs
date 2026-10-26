using FluentValidation;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using VDCBD.API.Common;

namespace VDCBD.API.Middlewares
{
    public class ValidationFilter : IAsyncActionFilter
    {
        private readonly IServiceProvider _serviceProvider;

        public ValidationFilter(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;
        }

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            foreach (var argument in context.ActionArguments.Values)
            {
                if (argument == null) continue;

                var validatorType = typeof(IValidator<>).MakeGenericType(argument.GetType());
                if (_serviceProvider.GetService(validatorType) is IValidator validator)
                {
                    var validationContext = new ValidationContext<object>(argument);
                    var result = await validator.ValidateAsync(validationContext, context.HttpContext.RequestAborted);

                    if (!result.IsValid)
                    {
                        var errors = result.Errors.Select(e => e.ErrorMessage).ToList();
                        context.Result = new BadRequestObjectResult(
                            ApiResponse<object>.FailureResponse("Validation failed", errors));
                        return;
                    }
                }
            }

            await next();
        }
    }
}
