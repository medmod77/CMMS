CMMS Plant Server — Windows Server 2025 Package
=================================================

FOR: IT Department
TARGET: Windows Server 2025 (64-bit)

CONTENTS
--------
Setup-CMMS-Plant.exe          Main installer (23.4 MB)
راهنمای-نصب-IT.txt            Installation guide (Persian, for IT)
README.txt                    This file

NO PREREQUISITES
----------------
The installer is fully self-contained:
  - Node.js runtime is embedded inside the .exe
  - No Visual C++ Redistributable
  - No .NET Framework
  - No database server (SQL/MySQL/etc.)
  - No IIS

Only requirement: Windows Server 2025 x64.

QUICK INSTALL
-------------
1. Copy this folder to the server
2. Right-click Setup-CMMS-Plant.exe → Run as administrator
3. Check all three boxes → Install
4. Open http://localhost:8080
5. Login: admin / admin123
6. Change admin password immediately
7. Run ipconfig, give users the IPv4 address with :8080

TECHNICAL
---------
Port:        8080/TCP (firewall rule added automatically)
Auto-start:  Scheduled Task "CMMS Plant Server" (ONSTART, 20s delay, SYSTEM)
Data:        C:\ProgramData\CMMS Plant Server\data\
Program:     C:\Program Files\CMMS Plant Server\
Backup:      Copy the data folder regularly

Company: Tose Peyvand (توس پیوند)
Date: 2026-11-03