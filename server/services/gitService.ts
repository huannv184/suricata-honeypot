import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execAsync = promisify(exec);

export class GitService {
  private readonly suricataRepoUrl = "https://github.com/huannv184/suricata.git";
  private readonly clonePath = path.join(process.cwd(), "suricata-repo");

  async cloneSuricataRepository(): Promise<{ success: boolean; message: string }> {
    try {
      // Check if directory already exists
      if (fs.existsSync(this.clonePath)) {
        // Pull latest changes
        const { stdout } = await execAsync("git pull origin main", { cwd: this.clonePath });
        return {
          success: true,
          message: `Repository updated successfully: ${stdout}`
        };
      }

      // Clone the repository
      const { stdout } = await execAsync(`git clone ${this.suricataRepoUrl} ${this.clonePath}`);
      return {
        success: true,
        message: `Repository cloned successfully: ${stdout}`
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to clone repository: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  async getRepositoryStatus(): Promise<{ exists: boolean; lastUpdate?: Date; branch?: string }> {
    try {
      if (!fs.existsSync(this.clonePath)) {
        return { exists: false };
      }

      const { stdout: branch } = await execAsync("git branch --show-current", { cwd: this.clonePath });
      const { stdout: lastCommit } = await execAsync("git log -1 --format=%cd", { cwd: this.clonePath });
      
      return {
        exists: true,
        branch: branch.trim(),
        lastUpdate: new Date(lastCommit.trim())
      };
    } catch (error) {
      return { exists: false };
    }
  }

  getRepositoryPath(): string {
    return this.clonePath;
  }
}

export const gitService = new GitService();
