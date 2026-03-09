-- StudentAttendanceDB initial schema
-- Safe to run multiple times (checks existence)

IF OBJECT_ID('dbo.Students', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.Students (
    StudentId NVARCHAR(32) NOT NULL PRIMARY KEY,
    FullName NVARCHAR(120) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    Department NVARCHAR(64) NOT NULL,
    StudyYear NVARCHAR(64) NOT NULL,
    GPA DECIMAL(4,2) NULL,
    RiskLabel NVARCHAR(16) NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Students_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_Students_UpdatedAt DEFAULT SYSUTCDATETIME()
  );
END

IF OBJECT_ID('dbo.AdminUsers', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.AdminUsers (
    AdminId NVARCHAR(32) NOT NULL PRIMARY KEY,
    PasswordHash NVARCHAR(255) NOT NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_AdminUsers_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_AdminUsers_UpdatedAt DEFAULT SYSUTCDATETIME()
  );
END

IF OBJECT_ID('dbo.Attendance', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.Attendance (
    AttendanceId UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Attendance_AttendanceId DEFAULT NEWID(),
    StudentId NVARCHAR(32) NOT NULL,
    AttDate DATE NOT NULL,
    Status NVARCHAR(16) NOT NULL,
    CreatedByRole NVARCHAR(16) NOT NULL,
    CreatedById NVARCHAR(32) NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_Attendance_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL CONSTRAINT DF_Attendance_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Attendance PRIMARY KEY (AttendanceId),
    CONSTRAINT FK_Attendance_Student FOREIGN KEY (StudentId) REFERENCES dbo.Students(StudentId) ON DELETE CASCADE,
    CONSTRAINT CK_Attendance_Status CHECK (Status IN ('Present', 'Absent')),
    CONSTRAINT UQ_Attendance_Student_Date UNIQUE (StudentId, AttDate)
  );
END

IF OBJECT_ID('dbo.AuditLog', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.AuditLog (
    AuditId BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ActorRole NVARCHAR(16) NOT NULL,
    ActorId NVARCHAR(32) NULL,
    Action NVARCHAR(32) NOT NULL, -- e.g. CREATE/UPDATE/DELETE/LOGIN
    Entity NVARCHAR(64) NOT NULL, -- e.g. Student/Attendance/Admin
    EntityId NVARCHAR(64) NULL,
    DetailJson NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2 NOT NULL CONSTRAINT DF_AuditLog_CreatedAt DEFAULT SYSUTCDATETIME()
  );
END

-- UpdatedAt triggers (simple)
IF OBJECT_ID('dbo.TR_Students_UpdatedAt', 'TR') IS NULL
EXEC('
  CREATE TRIGGER dbo.TR_Students_UpdatedAt ON dbo.Students
  AFTER UPDATE
  AS
  BEGIN
    SET NOCOUNT ON;
    UPDATE s SET UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Students s
    INNER JOIN inserted i ON s.StudentId = i.StudentId;
  END
');

IF OBJECT_ID('dbo.TR_AdminUsers_UpdatedAt', 'TR') IS NULL
EXEC('
  CREATE TRIGGER dbo.TR_AdminUsers_UpdatedAt ON dbo.AdminUsers
  AFTER UPDATE
  AS
  BEGIN
    SET NOCOUNT ON;
    UPDATE a SET UpdatedAt = SYSUTCDATETIME()
    FROM dbo.AdminUsers a
    INNER JOIN inserted i ON a.AdminId = i.AdminId;
  END
');

IF OBJECT_ID('dbo.TR_Attendance_UpdatedAt', 'TR') IS NULL
EXEC('
  CREATE TRIGGER dbo.TR_Attendance_UpdatedAt ON dbo.Attendance
  AFTER UPDATE
  AS
  BEGIN
    SET NOCOUNT ON;
    UPDATE t SET UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Attendance t
    INNER JOIN inserted i ON t.AttendanceId = i.AttendanceId;
  END
');

