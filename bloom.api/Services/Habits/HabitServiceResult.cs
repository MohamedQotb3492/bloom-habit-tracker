namespace bloom.api.Services.Habits;

public enum HabitResultStatus
{
    Success,
    NotFound,
    BadRequest
}

public class HabitServiceResult
{
    public HabitResultStatus Status { get; }
    public string? ErrorMessage { get; }

    protected HabitServiceResult(HabitResultStatus status, string? errorMessage)
    {
        Status = status;
        ErrorMessage = errorMessage;
    }

    public bool IsSuccess => Status == HabitResultStatus.Success;

    public static HabitServiceResult Success() =>
        new(HabitResultStatus.Success, null);

    public static HabitServiceResult NotFound(string message) =>
        new(HabitResultStatus.NotFound, message);

    public static HabitServiceResult BadRequest(string message) =>
        new(HabitResultStatus.BadRequest, message);
}

public class HabitServiceResult<T> : HabitServiceResult
{
    public T? Data { get; }

    private HabitServiceResult(HabitResultStatus status, T? data, string? errorMessage)
        : base(status, errorMessage)
    {
        Data = data;
    }

    public static HabitServiceResult<T> Success(T data) =>
        new(HabitResultStatus.Success, data, null);

    public new static HabitServiceResult<T> NotFound(string message) =>
        new(HabitResultStatus.NotFound, default, message);

    public new static HabitServiceResult<T> BadRequest(string message) =>
        new(HabitResultStatus.BadRequest, default, message);
}
