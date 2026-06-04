const ERROR_MAP: Record<string, string> = {
  'does not exist': '路径不存在，请检查输入的路径是否正确',
  'not a git repository': '该路径不是一个 Git 仓库',
  'already exists': '目标路径已存在',
  'Permission denied': '权限不足，请检查文件夹权限',
  'Could not read from remote': '无法连接远程仓库，请检查网络和仓库地址',
  'does not appear to be a git repository': '远程地址不是一个有效的 Git 仓库',
  'fatal: not a git repository': '当前不是一个 Git 仓库',
  'nothing to commit': '没有需要提交的更改',
  'no changes added to commit': '没有暂存的更改，请先暂存文件再提交',
  'Cannot delete the branch': '无法删除当前所在的分支',
  'is not fully merged': '分支未完全合并，如需强制删除请确认',
  'CONFLICT': '合并冲突，请手动解决冲突后再提交',
  'No repository opened': '请先打开一个仓库',
  'no tracking information': '当前分支没有设置远程跟踪，请先执行 git push -u 推送到远程',
  'No configured push destination': '没有配置远程仓库，请先添加远程地址 (git remote add)',
  'nothing to push': '没有需要推送的更改',
  'rejected': '远程有更新的提交，请先拉取再推送',
  'stash@{': '暂存记录不存在或已被应用',
  'dirty': '工作区有未提交的更改',
  'authentication': '认证失败，请检查仓库访问权限',
  'Host key verification failed': 'SSH 验证失败，请检查 SSH 配置',
  'Connection refused': '网络连接被拒绝，请检查网络',
  'Could not resolve host': '无法解析远程地址，请检查 URL 和网络',
}

export function translateError(msg: string): string {
  const lower = msg.toLowerCase()
  for (const [key, value] of Object.entries(ERROR_MAP)) {
    if (lower.includes(key.toLowerCase())) return value
  }
  // Clean up raw git error: take only the first meaningful line
  const cleaned = msg.split('\n').find(l => l.trim().length > 0) || msg
  return cleaned.replace(/^fatal:\s*/i, '').replace(/^error:\s*/i, '').trim()
}
