using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace bloom.api.Common;

public class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<GlobalExceptionHandler> logger,
    IHostEnvironment environment) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (statusCode, title, detail) = MapException(exception);

        if (statusCode >= StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception while processing {Method} {Path}",
                httpContext.Request.Method,
                httpContext.Request.Path);
        }
        else
        {
            logger.LogWarning(exception, "Handled {StatusCode} exception on {Method} {Path}",
                statusCode,
                httpContext.Request.Method,
                httpContext.Request.Path);
        }

        httpContext.Response.StatusCode = statusCode;

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Instance = httpContext.Request.Path
        };

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = problemDetails
        });
    }

    private (int StatusCode, string Title, string? Detail) MapException(Exception exception)
    {
        // Safety net for unique-index conflicts (e.g. duplicate username, email, or daily check-in).
        // SQL Server error 2601 = duplicate key row in unique index; 2627 = unique constraint violation.
        if (exception is DbUpdateException { InnerException: SqlException { Number: 2601 or 2627 } })
        {
            return (
                StatusCodes.Status409Conflict,
                "Conflict",
                "A record with the same unique value already exists.");
        }

        if (FindSqlException(exception) is { Number: 40613 or 40197 or 40501 or 49918 or 49919 or 49920 or -2 })
        {
            return (
                StatusCodes.Status503ServiceUnavailable,
                "Service Unavailable",
                "The database is waking up. Please try again in a few seconds.");
        }

        if (exception is UnauthorizedAccessException)
        {
            return (
                StatusCodes.Status401Unauthorized,
                "Unauthorized",
                "Authentication is required.");
        }

        if (exception is BadHttpRequestException badRequest)
        {
            return (
                badRequest.StatusCode,
                "Bad Request",
                environment.IsDevelopment() ? badRequest.Message : "The request was invalid.");
        }

        return (
            StatusCodes.Status500InternalServerError,
            "An unexpected error occurred.",
            environment.IsDevelopment() ? exception.Message : null);
    }

    private static SqlException? FindSqlException(Exception? exception)
    {
        while (exception is not null)
        {
            if (exception is SqlException sqlEx)
                return sqlEx;
            exception = exception.InnerException;
        }

        return null;
    }
}
