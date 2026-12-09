import { describeRepositoryContract } from "./contract";
import { memoryRepos } from "./index";

describeRepositoryContract("in-memory", async () => memoryRepos());
