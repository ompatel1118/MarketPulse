import { Outlet } from 'react-router-dom'
import { useOutletContext } from 'react-router-dom'

export default function CompanyManagementLayout() {
  const salesData = useOutletContext()
  return <Outlet context={salesData} />
}
