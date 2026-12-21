using Microsoft.AspNetCore.Authorization;
using VDCBD.API.Controllers;

namespace VDCBD.Tests;

public class CourseAuthorizationTests
{
    [Theory]
    [InlineData("GetCourseSummary")]
    [InlineData("GetAdminCourses")]
    public void AdministrativeCourseEndpoints_RequireAdminRole(string action)
    {
        var method = typeof(CourseController).GetMethod(action);
        Assert.NotNull(method);

        var authorization = method.GetCustomAttributes(typeof(AuthorizeAttribute), true)
            .Cast<AuthorizeAttribute>().SingleOrDefault();

        Assert.NotNull(authorization);
        Assert.Equal("Admin", authorization.Roles);
    }
}
