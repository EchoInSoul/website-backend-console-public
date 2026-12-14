import { SessionsTable } from '../components/sessions-table'

export function AccountSessionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">会话管理</h1>
        <p className="text-muted-foreground">查看并管理已登录此账户的设备。</p>
      </div>

      <SessionsTable />
    </div>
  )
}
