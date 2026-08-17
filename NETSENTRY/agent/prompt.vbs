
Set wshShell = CreateObject("WScript.Shell")
response = MsgBox("An administrator is requesting remote monitoring access to this computer." & vbCrLf & vbCrLf & "Do you want to allow this connection?", 4 + 32 + 4096, "NetSentry Access Request")
WScript.Quit response
