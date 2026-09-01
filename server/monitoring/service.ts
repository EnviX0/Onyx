export type MonitoringContext={operation?:string;entityType?:string;entityId?:string;severity?:"warning"|"error"|"critical"};
export interface ErrorMonitor{capture(error:unknown,context?:MonitoringContext):void}
class StructuredConsoleMonitor implements ErrorMonitor{capture(error:unknown,context:MonitoringContext={}){console.error(JSON.stringify({event:"application_error",message:error instanceof Error?error.message:"Unknown application error",...context,timestamp:new Date().toISOString()}))}}
export const errorMonitor:ErrorMonitor=new StructuredConsoleMonitor();
