import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execAsync = promisify(exec);

export class GitService {
  private readonly suricataRepoUrl = "https://github.com/huannv184/suricata.git";
  private readonly clonePath = path.join(process.cwd(), "suricata-repo");
  private readonly rulesPath = path.join(this.clonePath, "rules");

  async cloneSuricataRepository(): Promise<{ success: boolean; message: string }> {
    try {
      // Check if directory already exists
      if (fs.existsSync(this.clonePath)) {
        // Check if it's a valid git repository
        try {
          await execAsync("git status", { cwd: this.clonePath });
          // Pull latest changes
          const { stdout } = await execAsync("git pull origin main", { cwd: this.clonePath });
          await this.updateRulesFromRepo();
          return {
            success: true,
            message: `Repository updated successfully: ${stdout}`
          };
        } catch {
          // Remove corrupted directory and re-clone
          await execAsync(`rm -rf ${this.clonePath}`);
        }
      }

      // Clone the repository
      const { stdout } = await execAsync(`git clone ${this.suricataRepoUrl} ${this.clonePath}`);
      await this.updateRulesFromRepo();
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

  async getRepositoryStatus(): Promise<{ exists: boolean; lastUpdate?: Date; branch?: string; rulesCount?: number }> {
    try {
      if (!fs.existsSync(this.clonePath)) {
        return { exists: false };
      }

      const { stdout: branch } = await execAsync("git branch --show-current", { cwd: this.clonePath });
      const { stdout: lastCommit } = await execAsync("git log -1 --format=%cd", { cwd: this.clonePath });
      
      // Count rules files
      let rulesCount = 0;
      try {
        const rulesFiles = await this.getRulesFiles();
        rulesCount = rulesFiles.length;
      } catch {
        // Ignore error
      }
      
      return {
        exists: true,
        branch: branch.trim(),
        lastUpdate: new Date(lastCommit.trim()),
        rulesCount
      };
    } catch (error) {
      return { exists: false };
    }
  }

  getRepositoryPath(): string {
    return this.clonePath;
  }
  
  async getRulesFiles(): Promise<string[]> {
    try {
      const rulesFiles: string[] = [];
      
      if (fs.existsSync(this.rulesPath)) {
        const files = fs.readdirSync(this.rulesPath);
        for (const file of files) {
          if (file.endsWith('.rules')) {
            rulesFiles.push(path.join(this.rulesPath, file));
          }
        }
      }
      
      // Also check root directory
      const rootFiles = fs.readdirSync(this.clonePath);
      for (const file of rootFiles) {
        if (file.endsWith('.rules')) {
          rulesFiles.push(path.join(this.clonePath, file));
        }
      }
      
      return rulesFiles;
    } catch (error) {
      console.error("Failed to get rules files:", error);
      return [];
    }
  }
  
  async getRuleContent(ruleFile: string): Promise<string> {
    try {
      return fs.readFileSync(ruleFile, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to read rule file ${ruleFile}: ${error}`);
    }
  }
  
  async updateRulesFromRepo(): Promise<void> {
    try {
      const rulesFiles = await this.getRulesFiles();
      console.log(`Found ${rulesFiles.length} rule files in repository`);
      
      // Create a combined rules file for Suricata
      const combinedRulesPath = path.join(this.clonePath, 'suricata.rules');
      let combinedRules = '# Combined Suricata Rules from Repository\n';
      
      for (const ruleFile of rulesFiles) {
        try {
          const content = await this.getRuleContent(ruleFile);
          combinedRules += `\n# Rules from ${path.basename(ruleFile)}\n`;
          combinedRules += content + '\n';
        } catch (error) {
          console.warn(`Failed to read rule file ${ruleFile}:`, error);
        }
      }
      
      fs.writeFileSync(combinedRulesPath, combinedRules);
      console.log(`Combined rules written to ${combinedRulesPath}`);
    } catch (error) {
      console.error("Failed to update rules from repository:", error);
    }
  }
  
  async createCustomRule(ruleName: string, ruleContent: string): Promise<{ success: boolean; message: string }> {
    try {
      const customRulesPath = path.join(this.clonePath, 'custom.rules');
      const timestamp = new Date().toISOString();
      const ruleEntry = `\n# Custom rule: ${ruleName} (${timestamp})\n${ruleContent}\n`;
      
      fs.appendFileSync(customRulesPath, ruleEntry);
      
      // Update combined rules
      await this.updateRulesFromRepo();
      
      return {
        success: true,
        message: `Custom rule "${ruleName}" added successfully`
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to create custom rule: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}

export const gitService = new GitService();
