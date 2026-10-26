namespace VDCBD.API.Configs
{
    public class CloudinarySettings
    {
        public string CloudName { get; set; } = string.Empty;
        public string ApiKey { get; set; } = string.Empty;
        public string ApiSecret { get; set; } = string.Empty;
        public string Folder { get; set; } = "vdcbd";
        public string? CloudinaryUrl { get; set; }
    }
}
