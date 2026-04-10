using CellphoneEcommerce.API.DTOs;

namespace CellphoneEcommerce.API.Services.Interfaces;

public interface IJwtService
{
    string GenerateToken(UserDto user);
}
