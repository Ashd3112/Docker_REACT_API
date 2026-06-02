using System.Runtime.InteropServices;
using Microsoft.AspNetCore.Cors;

var builder = WebApplication.CreateBuilder(args);

// Enable CORS for frontend local development
const string CorsPolicy = "AllowAll";
builder.Services.AddCors(options =>
{
    options.AddPolicy(CorsPolicy, policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

builder.Services.AddEndpointsApiExplorer();

var app = builder.Build();

app.UseCors(CorsPolicy);

// In-memory tasks store for testing deployment orchestration
var tasks = new List<DeploymentTask>
{
    new(Guid.NewGuid().ToString("N")[..8], "Initialize Orchestration", "Pending", "Define service topology in docker-compose.yml"),
    new(Guid.NewGuid().ToString("N")[..8], "Containerize React App", "Pending", "Create multi-stage Nginx-based build"),
    new(Guid.NewGuid().ToString("N")[..8], "Containerize .NET API", "Pending", "Create optimized ASP.NET Core build runtime")
};

// 1. Health & Status endpoint
app.MapGet("/api/status", () =>
{
    var uptime = DateTime.UtcNow - System.Diagnostics.Process.GetCurrentProcess().StartTime.ToUniversalTime();
    return Results.Ok(new
    {
        Status = "Healthy",
        Uptime = $"{uptime.Days}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s",
        Runtime = RuntimeInformation.FrameworkDescription,
        OS = RuntimeInformation.OSDescription,
        Environment = app.Environment.EnvironmentName,
        Containerized = Environment.GetEnvironmentVariable("DOTNET_RUNNING_IN_CONTAINER") == "true" || 
                        Environment.GetEnvironmentVariable("DOCKER_CONTAINER") != null,
        Diagnostics = new
        {
            MemoryUsageMB = (System.Diagnostics.Process.GetCurrentProcess().WorkingSet64 / (1024 * 1024)),
            CpuCount = Environment.ProcessorCount,
            ThreadCount = System.Diagnostics.Process.GetCurrentProcess().Threads.Count
        }
    });
});

// 2. GET all tasks
app.MapGet("/api/tasks", () => Results.Ok(tasks));

// 3. POST new task
app.MapPost("/api/tasks", (CreateTaskRequest request) =>
{
    if (string.IsNullOrWhiteSpace(request.Title))
    {
        return Results.BadRequest(new { Message = "Title is required" });
    }
    
    var newTask = new DeploymentTask(
        Guid.NewGuid().ToString("N")[..8],
        request.Title,
        "Active",
        request.Description ?? "No description provided"
    );
    
    tasks.Add(newTask);
    return Results.Created($"/api/tasks/{newTask.Id}", newTask);
});

// 4. DELETE a task
app.MapDelete("/api/tasks/{id}", (string id) =>
{
    var task = tasks.FirstOrDefault(t => t.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
    if (task == null)
    {
        return Results.NotFound(new { Message = "Task not found" });
    }
    
    tasks.Remove(task);
    return Results.Ok(new { Message = "Task deleted successfully", Id = id });
});

app.Run();

record DeploymentTask(string Id, string Title, string Status, string Description);
record CreateTaskRequest(string Title, string Description);
