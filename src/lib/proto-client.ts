import { Root, util } from "protobufjs";

util.Long = require("long");
util.configure();

export const protoRoot = Root.fromJSON({
  nested: {
    taskforge: {
      nested: {
        User: {
          fields: {
            id: { type: "string", id: 1 },
            name: { type: "string", id: 2 },
            email: { type: "string", id: 3 },
          },
        },
        Project: {
          fields: {
            id: { type: "string", id: 1 },
            name: { type: "string", id: 2 },
            description: { type: "string", id: 3 },
          },
        },
        Task: {
          fields: {
            id: { type: "string", id: 1 },
            title: { type: "string", id: 2 },
            description: { type: "string", id: 3 },
            status: { type: "string", id: 4 },
            priority: { type: "string", id: 5 },
            dueDate: { type: "string", id: 6 },
            assignedTo: { type: "string", id: 7 },
            projectId: { type: "string", id: 8 },
            assignee: { type: "User", id: 9 },
            project: { type: "Project", id: 10 },
            createdAt: { type: "string", id: 11 },
            updatedAt: { type: "string", id: 12 },
          },
        },
        TaskList: {
          fields: {
            tasks: { rule: "repeated", type: "Task", id: 1 },
          },
        },
      },
    },
  },
});

export const TaskMessage = protoRoot.lookupType("taskforge.Task");
export const TaskListMessage = protoRoot.lookupType("taskforge.TaskList");
