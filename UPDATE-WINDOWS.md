# Update Zubaan while keeping your key

This version changes both backend and frontend and installs document-reading packages. Use a new folder so the old working copy stays available.

1. In the PowerShell window running the old app, press Ctrl+C.
2. Find the old .env file containing your key. It is next to requirements.txt. File Explorer's View → Show → Hidden items can help locate it. Copy this file to a private backup folder.
3. Extract zubaan-advanced.zip into a new location. Open its zubaan-advanced folder. You should see start.cmd, requirements.txt, backend and frontend together.
4. Copy your old .env into this new folder, alongside start.cmd. This ZIP contains .env.example and deliberately excludes .env. Keep the file named exactly .env, without a .txt extension.
5. Install 64-bit Python 3.12 from https://www.python.org/downloads/ if needed. The launcher requests Python 3.12 because this is the version tested for the document-reading packages.
6. Double-click start.cmd. It starts from its own folder, creates a new .venv if needed, installs packages and starts the server. It creates an example .env only if no .env exists. It never overwrites an existing .env.
7. Wait until Uvicorn says it is running. Open http://127.0.0.1:8000 and press Ctrl+F5. Keep the command window open while running locally.
8. Open http://127.0.0.1:8000/api/health. configured=true means a key is present, not that authentication was tested. Try the loan example first, then exit demo and perform a live check using fictional inputs.
9. Keep the old folder until you have verified PDF upload, a live comparison and speech. You may delete it afterwards because the new copy has its own .env and .venv.

## If double-clicking is blocked or you prefer PowerShell

Open the new folder containing requirements.txt. In File Explorer's address bar, type powershell and press Enter. Run these commands one at a time.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --no-access-log
```

If the server says the port is in use, stop the old Zubaan terminal. If requirements.txt is missing, you are in the outer extraction folder. Open the inner folder containing start.cmd.

If onnxruntime reports a missing DLL on Windows, install Microsoft's current Visual C++ Redistributable for x64 from https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist and restart the app. Use 64-bit Python. Do not download individual DLLs from third-party sites.

Your existing API key remains in the .env you copied. Do not upload it to GitHub or share it in chat. Deployment environment variables remain separate from this local file.
